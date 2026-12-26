# McLics - Monte Carlo Liquid Crystal Simulator
# Copyright (C) 2026 The McLics authors (see AUTHORS)
# SPDX-License-Identifier: GPL-3.0-or-later
# ===========================================================================
#  Makefile do núcleo McLics dentro do app McLiCS (Windows com MSYS2/MinGW, ou Linux)
#    make            -> dist/<plataforma>/mc_sim      (CPU + GPU, precisa do nvcc; sem nvcc, faz o build de CPU)
#    make CPU        -> dist/<plataforma>/mc_sim_cpu  (só CPU)
#    make test       -> confere o mc_sim_cpu contra resultados conhecidos (tests/run_checks.py)
#    make test-gpu   -> os mesmos testes com o mc_sim nos modos GPU
#    make clean      -> apaga objetos e executáveis
#    make clean-data -> apaga a saída de simulações feitas nesta pasta
#  O app procura os executáveis por esses nomes e nessa pasta (apps/desktop/main/main.js).
# ===========================================================================
ifeq ($(OS),Windows_NT)
    PLATFORM := win-x64
    EXE      := .exe
    PYTHON   ?= py -3
else
    PLATFORM := linux-x64
    EXE      :=
    PYTHON   ?= python3
endif

PROGRAM_GPU := mc_sim$(EXE)
PROGRAM_CPU := mc_sim_cpu$(EXE)

OUT_DIR   := dist/$(PLATFORM)
BUILD_DIR := build/$(PLATFORM)

COMPILER := g++
GPUCOMP  := nvcc
FLAGS    := -O3 -fopenmp -static
GPUFLAGS := -O3
LIB      := -lm -lgsl -lgslcblas -lgomp
USECUDA  := -D CUDA__="CUDA"

ifeq ($(OS),Windows_NT)
    # No Windows o nvcc exige MSVC, incompatível com objetos do g++: só build de CPU
    .DEFAULT_GOAL := CPU
else ifeq (,$(shell which nvcc 2>/dev/null))
    .DEFAULT_GOAL := CPU
else
    .DEFAULT_GOAL := all
endif

CPPS   := $(wildcard src/*.cpp)
CUDA   := $(wildcard src/*.cu)
# todo fonte depende de todos os cabeçalhos (.h e .cuh)
HEADER := $(wildcard include/*.h) $(wildcard include/*.cuh)

# Objetos de CPU e GPU ficam separados: o build de CPU nunca reaproveita objetos compilados com -DCUDA__
CPUOBJS := $(patsubst src/%.cpp,$(BUILD_DIR)/cpu/%.o,$(CPPS))
GPUOBJS := $(patsubst src/%.cpp,$(BUILD_DIR)/gpu/%.o,$(CPPS))
CBJS    := $(patsubst src/%.cu,$(BUILD_DIR)/gpu/%.cuda.o,$(CUDA))
DBGOBJS := $(patsubst src/%.cpp,$(BUILD_DIR)/dbg/%.o,$(CPPS))
DBGCBJS := $(patsubst src/%.cu,$(BUILD_DIR)/dbg/%.cuda.o,$(CUDA))

all: $(OUT_DIR)/$(PROGRAM_GPU)
CPU: $(OUT_DIR)/$(PROGRAM_CPU)

$(OUT_DIR)/$(PROGRAM_GPU): $(GPUOBJS) $(CBJS) | $(OUT_DIR)
	$(GPUCOMP) $(GPUFLAGS) $(GPUOBJS) $(CBJS) $(LIB) -o $@
$(OUT_DIR)/$(PROGRAM_CPU): $(CPUOBJS) | $(OUT_DIR)
	$(COMPILER) $(FLAGS) $(CPUOBJS) $(LIB) -o $@

$(CPUOBJS): $(BUILD_DIR)/cpu/%.o: src/%.cpp $(HEADER) | $(BUILD_DIR)/cpu
	$(COMPILER) $(FLAGS) -c $< -o $@
$(GPUOBJS): $(BUILD_DIR)/gpu/%.o: src/%.cpp $(HEADER) | $(BUILD_DIR)/gpu
	$(COMPILER) $(FLAGS) -c $< -o $@ $(USECUDA)
$(CBJS): $(BUILD_DIR)/gpu/%.cuda.o: src/%.cu $(HEADER) | $(BUILD_DIR)/gpu
	$(GPUCOMP) $(GPUFLAGS) -dc -c $< -o $@ $(USECUDA)

$(OUT_DIR) $(BUILD_DIR)/cpu $(BUILD_DIR)/gpu $(BUILD_DIR)/dbg:
	@mkdir -p $@

debug: $(DBGOBJS) $(DBGCBJS) | $(OUT_DIR)
	$(GPUCOMP) -O0 -g -Xcompiler -fopenmp -lineinfo $(DBGOBJS) $(DBGCBJS) $(LIB) -o $(OUT_DIR)/$(PROGRAM_GPU)_debug
$(DBGOBJS): $(BUILD_DIR)/dbg/%.o: src/%.cpp $(HEADER) | $(BUILD_DIR)/dbg
	$(COMPILER) -O0 -g $(filter-out -O%,$(FLAGS)) -c $< -o $@ $(USECUDA)
$(DBGCBJS): $(BUILD_DIR)/dbg/%.cuda.o: src/%.cu $(HEADER) | $(BUILD_DIR)/dbg
	$(GPUCOMP) -O0 -g $(filter-out -O%,$(GPUFLAGS)) -lineinfo -dc -c $< -o $@ $(USECUDA)

test: CPU
	$(PYTHON) tests/run_checks.py $(OUT_DIR)/$(PROGRAM_CPU)
test-gpu: all
	$(PYTHON) tests/run_checks.py $(OUT_DIR)/$(PROGRAM_GPU) --gpu

renew: clean all

clean:
	@rm -f $(OUT_DIR)/$(PROGRAM_GPU) $(OUT_DIR)/$(PROGRAM_CPU) $(OUT_DIR)/$(PROGRAM_GPU)_debug
	@rm -fr build

clean-data:
	@rm -f ic.csv po.dat director_field_*.csv mclics_*.png

.PHONY: all CPU debug test test-gpu renew clean clean-data
